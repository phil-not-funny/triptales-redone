using System;
using System.Collections.Generic;

namespace Triptales.Application.Dtos
{
    public record PostRouteDto(Guid Guid, string Name, List<List<double[]>> Segments);
}
