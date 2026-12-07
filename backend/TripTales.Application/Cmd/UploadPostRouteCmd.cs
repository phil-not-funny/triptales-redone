using Microsoft.AspNetCore.Http;

namespace Triptales.Application.Cmd
{
    public record UploadPostRouteCmd(IFormFile? Route);
}
