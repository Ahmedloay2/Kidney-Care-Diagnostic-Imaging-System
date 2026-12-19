using NephroCare.Application.DTOs.Billing;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

/// <summary>Price list (BIL-01): several services per category, unique by (category, name), price above zero, no retiring.</summary>
public class PriceListService(
    IRepository<Service> services,
    IRepository<AppUser> users,
    IUnitOfWork unitOfWork,
    ICurrentUserService currentUser,
    IAuditService audit,
    IBillingMapper billingMapper) : IPriceListService
{
    private const string CategoryError = "Category must be consultation, ct_read or dialysis.";
    private const string PriceError = "Price must be above zero (at most 2 decimals, below 100,000,000).";

    public async Task<List<ServiceResponse>> ListAsync(CancellationToken ct = default) =>
        (await services.GetAllAsync(cancellationToken: ct))
        .OrderBy(s => s.Category).ThenBy(s => s.Name)
        .Select(billingMapper.ToResponse).ToList();

    public async Task<ServiceResponse> CreateAsync(CreateServiceRequest request, CancellationToken ct = default)
    {
        var errors = new Dictionary<string, string[]>();
        var name = request.Name?.Trim() ?? string.Empty;
        if (name.Length == 0) errors["name"] = ["Name is required."];
        if (!TryParseCategory(request.Category, out var category)) errors["category"] = [CategoryError];
        if (request.PriceEgp is not decimal price || !ValidPrice(price)) errors["price_egp"] = [PriceError];
        if (errors.Count > 0) throw new ValidationException(errors);

        if (await services.ExistByAsync(s => s.Category == category && s.Name.ToLower() == name.ToLower(), ct))
            throw new ConflictException("A service with this name already exists in this category.");

        var service = new Service { Name = name, Category = category, PriceEgp = request.PriceEgp!.Value };
        var actorId = await GetCurrentUserIdAsync(ct);

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            await services.AddAsync(service, ct);
            await unitOfWork.SaveChangesAsync(ct);
            await audit.LogAsync(actorId, "service_create", "service", service.Id,
                new { name, category = category.ToString(), price_egp = service.PriceEgp }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return billingMapper.ToResponse(service);
    }

    public async Task<ServiceResponse> PatchAsync(int serviceId, PatchServiceRequest request, CancellationToken ct = default)
    {
        if (request.Category is not null)
            throw new ValidationException("category", "Category cannot be changed.");

        var service = await services.GetByAsync(s => s.Id == serviceId, ct)
            ?? throw new NotFoundException("Service not found.");

        var errors = new Dictionary<string, string[]>();
        string? name = null;
        if (request.Name is not null)
        {
            name = request.Name.Trim();
            if (name.Length == 0) errors["name"] = ["Name cannot be empty."];
        }
        if (request.PriceEgp is decimal p && !ValidPrice(p)) errors["price_egp"] = [PriceError];
        if (errors.Count > 0) throw new ValidationException(errors);

        if (name is not null && !string.Equals(name, service.Name, StringComparison.Ordinal)
            && await services.ExistByAsync(s => s.Id != service.Id && s.Category == service.Category
                                                && s.Name.ToLower() == name.ToLower(), ct))
            throw new ConflictException("A service with this name already exists in this category.");

        var before = new { name = service.Name, price_egp = service.PriceEgp };
        if (name is not null) service.Name = name;
        if (request.PriceEgp is decimal price) service.PriceEgp = price;   // existing invoices keep their snapshot

        var actorId = await GetCurrentUserIdAsync(ct);
        await audit.LogAsync(actorId, "service_update", "service", service.Id,
            new { before, after = new { name = service.Name, price_egp = service.PriceEgp } }, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return billingMapper.ToResponse(service);
    }

    // numeric(10,2): above zero, at most two decimals and eight integer digits
    private static bool ValidPrice(decimal price) =>
        price > 0 && price < 100_000_000m && decimal.Round(price, 2) == price;

    internal static bool TryParseCategory(string? value, out ServiceCategory category)
    {
        category = default;
        var name = Enum.GetNames<ServiceCategory>().FirstOrDefault(n =>
            string.Equals(n, value?.Replace("_", "").Trim(), StringComparison.OrdinalIgnoreCase));
        return name is not null && Enum.TryParse(name, out category);
    }

    private async Task<int> GetCurrentUserIdAsync(CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        var user = await users.GetByAsync(u => u.Guid == guid, ct)
            ?? throw new UnauthorizedException("Account not found or deactivated.");
        return user.Id;
    }
}
