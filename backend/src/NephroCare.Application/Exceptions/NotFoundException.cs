using Microsoft.AspNetCore.Http;


namespace NephroCare.Application.Exceptions
{
    public class NotFoundException : AppException
    {
        public override int StatusCode => StatusCodes.Status404NotFound;
        public override string Title => "Not Found";

        public NotFoundException(string message) : base(message) { }
    }
}
