using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Graph;
using Triptales.Application.Model;
using Triptales.Repository;
using Triptales.Webapi.Controllers;
using Triptales.Webapi.Services;

namespace proxreal_backend.Controllers
{
    [Route("api/[controller]")]
    public class NotificationController : ApiControllerBase
    {
        private readonly NotificationRepository _notifRepository;
        private readonly ModelConversions _modelConversions;

        public NotificationController(UserService userService, NotificationRepository notificationRepository, ModelConversions modelConversions) : base(userService)
        {
            _notifRepository = notificationRepository;
            _modelConversions = modelConversions;
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetNotifications()
        {
            var authorized = await GetAuthenticatedOrDefault();
            if (authorized is null)
                return Unauthorized();

            var notifs = await _notifRepository.GetForUser(authorized.Guid);
            return Ok(notifs.Select(n => _modelConversions.ToNotificationDto(n)).OrderByDescending(n => n.CreatedAt).ToList());
        }

        [HttpPost("read")]
        [Authorize]
        public async Task<IActionResult> ReadNotifications()
        {
            var authorized = await GetAuthenticatedOrDefault();
            if (authorized is null)
                return Unauthorized();

            var result = await _notifRepository.ReadAllForUser(authorized.Guid);
            return Ok(result);
        }
    }
}
