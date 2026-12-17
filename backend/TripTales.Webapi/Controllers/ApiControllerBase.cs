using System;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Triptales.Application.Model;
using Triptales.Webapi.Services;

namespace Triptales.Webapi.Controllers
{
    /// <summary>
    /// Base class for API controllers that need to know the user behind the current request.
    /// </summary>
    [ApiController]
    public abstract class ApiControllerBase : ControllerBase
    {
        private readonly UserService _userService;

        protected ApiControllerBase(UserService userService)
        {
            _userService = userService;
        }

        /// <summary>
        /// Resolves the user of the current request from the JWT identity.
        /// </summary>
        /// <returns>The authenticated user, or <c>null</c> for anonymous requests.</returns>
        protected async Task<User?> GetAuthenticatedOrDefault()
        {
            // The "sub" claim, because the username can change while the token is still valid.
            return Guid.TryParse(HttpContext.User.FindFirstValue(ClaimTypes.NameIdentifier), out var guid)
                ? await _userService.GetUserByGuid(guid)
                : null;
        }
    }
}
