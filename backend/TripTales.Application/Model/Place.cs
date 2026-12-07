using System.ComponentModel.DataAnnotations;

namespace Triptales.Application.Model
{
    public record Place(
        [Required, MaxLength(255)] string Name,
        [Range(-90d, 90d)] double Lat,
        [Range(-180d, 180d)] double Lng);
}
