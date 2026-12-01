using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Triptales.Application.Dtos
{
    public record NotificationDto(Guid Guid, bool Read, DateTime CreatedAt, UserPublicSmallDto Causer, string Type);
}
