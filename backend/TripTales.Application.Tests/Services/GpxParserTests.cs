using System.Text;
using Triptales.Webapi.Services;

namespace Triptales.Application.Tests.Services
{
    public sealed class GpxParserTests
    {
        private static List<List<double[]>>? Parse(string content, string prefix = "") =>
            GpxParser.Parse(new MemoryStream(Encoding.UTF8.GetBytes(
                $"{prefix}<gpx xmlns=\"http://www.topografix.com/GPX/1/1\">{content}</gpx>")));

        private static string Points(string name, int count) => string.Concat(Enumerable.Range(0, count).Select(i =>
            FormattableString.Invariant($"<{name} lat=\"{47 + i / 10000d}\" lon=\"13.5\"><time>2026-01-01T00:00:00Z</time></{name}>")));

        [Fact]
        public void Parse_WhenTrackHasSegments_ShouldKeepThemSeparate()
        {
            var segments = Parse($"<trk><trkseg>{Points("trkpt", 3)}</trkseg><trkseg>{Points("trkpt", 2)}</trkseg></trk>");

            Assert.Equal(new[] { 3, 2 }, segments!.Select(s => s.Count));
            Assert.Equal(new[] { 13.5, 47 }, segments![0][0]);
        }

        [Fact]
        public void Parse_WhenPlannedRoute_ShouldReturnItsPoints() =>
            Assert.Equal(2, Assert.Single(Parse($"<rte>{Points("rtept", 2)}</rte>")!).Count);

        [Fact]
        public void Parse_WhenTrackIsLong_ShouldThinItOutAndKeepTheEnd()
        {
            var segment = Assert.Single(Parse($"<trk><trkseg>{Points("trkpt", 9000)}</trkseg></trk>")!);

            Assert.InRange(segment.Count, 1000, 2001);
            Assert.Equal(47.8999, segment[^1][1]);
        }

        [Theory]
        [InlineData("")]
        [InlineData("<wpt lat=\"47\" lon=\"13\"/>")]
        [InlineData("<trk><trkseg><trkpt lat=\"47\" lon=\"13\"/></trkseg></trk>")]
        [InlineData("<trk><trkseg><trkpt lat=\"91\" lon=\"13\"/><trkpt lat=\"47\" lon=\"13\"/></trkseg></trk>")]
        [InlineData("<trk><trkseg><trkpt lat=\"NaN\" lon=\"13\"/><trkpt lat=\"47\" lon=\"13\"/></trkseg></trk>")]
        [InlineData("<trk><trkseg><trkpt lon=\"13\"/><trkpt lat=\"47\" lon=\"13\"/></trkseg></trk>")]
        [InlineData("<trk>")]
        public void Parse_WhenInvalid_ShouldReturnNull(string content) => Assert.Null(Parse(content));

        [Fact]
        public void Parse_WhenDtdIsPresent_ShouldReturnNull() =>
            Assert.Null(Parse($"<rte>{Points("rtept", 2)}</rte>", "<!DOCTYPE gpx [<!ENTITY x SYSTEM \"file:///etc/passwd\">]>"));
    }
}
