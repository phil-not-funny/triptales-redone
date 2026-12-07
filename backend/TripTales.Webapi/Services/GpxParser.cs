using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Xml;
using System.Xml.Linq;

namespace Triptales.Webapi.Services
{
    public static class GpxParser
    {
        private const int MaxPoints = 2000;

        public static List<List<double[]>>? Parse(Stream gpx)
        {
            try
            {
                var settings = new XmlReaderSettings { DtdProcessing = DtdProcessing.Prohibit, XmlResolver = null };
                using var reader = XmlReader.Create(gpx, settings);

                var segments = XDocument.Load(reader).Descendants()
                    .Where(e => e.Name.LocalName is "trkseg" or "rte")
                    .Select(s => s.Elements().Where(e => e.Name.LocalName is "trkpt" or "rtept").Select(ToPosition).ToList())
                    .Where(s => s.Count >= 2)
                    .ToList();
                if (segments.Count is 0 or > MaxPoints / 2) return null;

                var step = (int)Math.Ceiling(segments.Sum(s => s.Count) / (double)MaxPoints);
                return segments
                    .Select(s => s.Where((_, i) => i % step == 0 || i == s.Count - 1).ToList())
                    .ToList();
            }
            catch (Exception e) when (e is XmlException or FormatException)
            {
                return null;
            }
        }

        private static double[] ToPosition(XElement point) =>
            [ToCoordinate(point, "lon", 180), ToCoordinate(point, "lat", 90)];

        private static double ToCoordinate(XElement point, string attribute, double limit)
        {
            var value = double.Parse(point.Attribute(attribute)?.Value ?? "", NumberStyles.Float, CultureInfo.InvariantCulture);
            if (!(Math.Abs(value) <= limit)) throw new FormatException($"Invalid {attribute}");
            return Math.Round(value, 5);
        }
    }
}
