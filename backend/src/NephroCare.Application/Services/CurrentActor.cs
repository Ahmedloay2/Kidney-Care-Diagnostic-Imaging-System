using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Services;

public class CurrentActor(ICurrentUserService currentUser, IRepository<Staff> staff) : ICurrentActor
{
    private Staff? _staff;                                   // one lookup per request

    public async Task<Staff> GetStaffAsync(CancellationToken ct = default)
    {
        if (_staff is not null) return _staff;

        var guid = currentUser.UserGuid;
        _staff = await staff.GetByAsync(s => s.User.Guid == guid, q => q.Include(s => s.User), ct)
            ?? throw new ForbiddenException("Staff profile not found.");
        return _staff;
    }

    public async Task<int> GetUserIdAsync(CancellationToken ct = default) =>
        (await GetStaffAsync(ct)).UserId;
}