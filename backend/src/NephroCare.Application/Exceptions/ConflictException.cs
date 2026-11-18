using Microsoft.AspNetCore.Http;

namespace NephroCare.Application.Exceptions;

public class ConflictException : AppException
{
    public override int StatusCode => StatusCodes.Status409Conflict;
    public override string Title => "Conflict";
    public IReadOnlyList<string> Reasons { get; }

    public ConflictException(string message, IEnumerable<string>? reasons = null) : base(message)
    {
        Reasons = reasons?.ToList() ?? [];
    }
}