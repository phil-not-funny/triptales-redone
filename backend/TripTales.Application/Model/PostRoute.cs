using System.Collections.Generic;

namespace Triptales.Application.Model
{
    public class PostRoute : BaseEntity
    {
        public PostRoute(string name, string file, List<List<double[]>> segments)
        {
            Name = name;
            File = file;
            Segments = segments;
        }

#pragma warning disable CS8618
        protected PostRoute() { }
#pragma warning restore CS8618

        public string Name { get; set; }
        public int? DayIndex { get; set; }
        public string File { get; set; }
        public List<List<double[]>> Segments { get; set; }
    }
}
