using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Listening.Request;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class ListeningItemStatusRequestDto
{
    [Required]
    public bool? IsPublished { get; set; }
}
