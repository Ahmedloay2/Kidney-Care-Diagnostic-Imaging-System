namespace NephroCare.Application.Common;

/// <summary>Audit action names that more than one module reads or writes.</summary>
public static class AuditActions
{
    /// <summary>
    /// Written by Hemodialysis when a plan is stopped after consecutive missed sessions
    /// (entity "dialysis_plan", entity_id = plan id). The patient chart shows a banner from it.
    /// </summary>
    public const string DialysisPlanAutoStop = "plan_auto_stop";      // audit_log.action is varchar(20)
}
