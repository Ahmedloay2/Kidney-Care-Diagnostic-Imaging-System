using Microsoft.AspNetCore.Http;

namespace NephroCare.Application.Exceptions
{
    public class ValidationException : AppException
    {
        public override int StatusCode => StatusCodes.Status422UnprocessableEntity;   // was 400
        public override string Title => "Validation failure";
        public List<ErrorDetail> Errors { get; } = new();

        public ValidationException() : base("One or more validation failures occurred.") { }

        public ValidationException(string property, string message)
            : this(new Dictionary<string, string[]> { [property] = [message] }) { }

        public ValidationException(IDictionary<string, string[]> errorsDict) : this()
        {
            Errors = errorsDict
                .SelectMany(kvp => kvp.Value.Select(m => new ErrorDetail { Property = kvp.Key, Error = m }))
                .ToList();
        }
    }
}