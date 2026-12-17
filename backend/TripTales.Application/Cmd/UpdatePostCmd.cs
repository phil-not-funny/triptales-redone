using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using Triptales.Application.Model;

namespace Triptales.Application.Cmd
{
    public record UpdatePostCmd([Required, MaxLength(255)] string Title, [Required, MaxLength(5000)] string Description, string StartDate, string EndDate, List<string> Pictures, List<UpdatePostDayCmd> Days, [MaxLength(50)] List<Place> Places, List<Guid> Routes);

    public record UpdatePostDayCmd([Required, MaxLength(255)] string Title, [Required, MaxLength(5000)] string Description, string Date, List<string> Pictures, [MaxLength(50)] List<Place> Places, List<Guid> Routes);

}
