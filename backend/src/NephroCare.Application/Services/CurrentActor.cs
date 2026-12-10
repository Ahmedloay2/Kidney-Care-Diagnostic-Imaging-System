using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Services;

public class CurrentActor(
    ICurrentUserService currentUser,
    IRepository<Staff> staff,
    IRepository<AppUser> users) : ICurrentActor
{
    private Staff? _staff;                                   // one lookup per request
    private int? _userId;

    /// <summary>Staff only (doctor, nurse, receptionist, admin). Patients have no staff row.</summary>
    public async Task<Staff> GetStaffAsync(CancellationToken ct = default)
    {
        if (_staff is not null) return _staff;

        var guid = currentUser.UserGuid;
        _staff = await staff.GetByAsync(s => s.User.Guid == guid, q => q.Include(s => s.User), ct)
            ?? throw new ForbiddenException("Staff profile not found.");
        return _staff;
    }

    /// <summary>app_user.id for the audit log. Works for every role, patients included.</summary>
    public async Task<int> GetUserIdAsync(CancellationToken ct = default)
    {
        if (_userId is int id) return id;

        var guid = currentUser.UserGuid;
        var user = await users.GetByAsync(u => u.Guid == guid, ct)
            ?? throw new UnauthorizedException("Account not found or deactivated.");
        _userId = user.Id;
        return user.Id;
    }
}