using System;
using System.Collections.Generic;

namespace Triptales.Application.Dtos
{
    public record UserPrivateDto(Guid Guid, string Username, string DisplayName, string Email, string? ProfilePicture, string Role, int Notifications, List<Guid> Friends);
}
