using Microsoft.AspNetCore.Http;
using SkiaSharp;
using System;
using System.IO;
using System.Threading.Tasks;

namespace Triptales.Webapi.Services
{
    public class LocalFileService : IFileService
    {
        // Uploads are re-encoded as JPEG and capped at this many pixels on the longer
        // edge. Anything already within the limit keeps its original size - we only
        // ever shrink, never enlarge.
        private const int MaxDimension = 1600;
        private const int JpegQuality = 80;

        public LocalFileService()
        {
            
        }

        public Task<bool> DeleteFile(string fileName) => Delete("Images", fileName);

        public Task<bool> DeleteRoute(string fileName) => Delete("Routes", fileName);

        public async Task UploadRoute(IFormFile file, string fileName)
        {
            var folder = Directory.CreateDirectory(Path.Combine(Directory.GetCurrentDirectory(), "Routes"));
            using var stream = new FileStream(Path.Combine(folder.FullName, fileName), FileMode.Create);
            await file.CopyToAsync(stream);
        }

        private static Task<bool> Delete(string folder, string fileName)
        {
            string path = Path.Combine(Directory.GetCurrentDirectory(), folder, fileName);
            if (File.Exists(path))
            {
                File.Delete(path);
                return Task.FromResult(true);
            }
            return Task.FromResult(false);
        }

        public async Task<bool> UploadFile(IFormFile file, string fileName)
        {
            string path = Path.Combine(Directory.GetCurrentDirectory(), "Images", fileName);

            using var upload = file.OpenReadStream();
            using var image = SKImage.FromEncodedData(upload);
            if (image is null) return false;

            var scale = Math.Min(1f, (float)MaxDimension / Math.Max(image.Width, image.Height));
            using var bitmap = new SKBitmap(new SKImageInfo(
                Math.Max(1, (int)MathF.Round(image.Width * scale)),
                Math.Max(1, (int)MathF.Round(image.Height * scale)),
                SKColorType.Rgba8888, SKAlphaType.Premul, SKColorSpace.CreateSrgb()));
            if (!image.ScalePixels(bitmap.PeekPixels(), new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear)))
                return false;

            using var jpeg = bitmap.Encode(SKEncodedImageFormat.Jpeg, JpegQuality);
            using var stream = new FileStream(path, FileMode.Create);
            await jpeg.AsStream().CopyToAsync(stream);
            return true;
        }
    }
}
