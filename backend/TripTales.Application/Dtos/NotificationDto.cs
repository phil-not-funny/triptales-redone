using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Triptales.Application.Dtos
{
    public record NotificationDto(Guid Guid, bool Read, DateTime CreatedAt, string Type, NotificationContextDto Context);
    public record NotificationContextDto(UserPublicSmallDto? Causer, PostSmallDto? Post, PostCommentDto? Comment);
}
