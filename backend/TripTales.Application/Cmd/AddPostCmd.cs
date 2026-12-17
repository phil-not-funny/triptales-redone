using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using Triptales.Application.Model;

namespace Triptales.Application.Cmd
{
        public record AddPostCmd([Required, MaxLength(255)] string Title, [Required, MaxLength(5000)] string Description, string StartDate, string EndDate, List<AddPostDayCmd> Days, [MaxLength(50)] List<Place>? Places = null);
        public record AddPostDayCmd([Required, MaxLength(255)] string Title, [Required, MaxLength(5000)] string Description, string Date, [MaxLength(50)] List<Place>? Places = null);
}
