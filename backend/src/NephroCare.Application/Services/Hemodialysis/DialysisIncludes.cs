using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Services.Hemodialysis;

public static class DialysisIncludes
{
    public static readonly Func<IQueryable<DialysisSession>, IIncludableQueryable<DialysisSession, object>> SessionAll =
        q => q.Include(s => s.Plan).ThenInclude(p => p.Patient).ThenInclude(pt => pt.User)
              .Include(s => s.Station)
              .Include(s => s.Nurse).ThenInclude(n => n!.User);

    public static readonly Func<IQueryable<DialysisPlan>, IIncludableQueryable<DialysisPlan, object>> PlanPeople =
        q => q.Include(p => p.Patient).ThenInclude(pt => pt.User)
              .Include(p => p.Doctor);
}