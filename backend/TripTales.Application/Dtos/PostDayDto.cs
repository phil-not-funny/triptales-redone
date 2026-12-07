using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Text;
using System.Threading.Tasks;
using Triptales.Application.Model;

namespace Triptales.Application.Dtos
{
    public record PostDayDto(string Title, string Description, string Date, List<string> Pictures, List<Place> Places, List<PostRouteDto> Routes);
}
