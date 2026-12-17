using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Triptales.Application.Cmd
{
    public record AddCommentCmd(Guid? Parent, Guid? Post, [MaxLength(5000)] string Content);
}
