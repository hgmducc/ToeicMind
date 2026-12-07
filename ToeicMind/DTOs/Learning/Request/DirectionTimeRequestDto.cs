using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Learning.Request;

// Không tính vào giờ thi
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class DirectionTimeRequestDto
{
    [Range(1, 3600)]
    public int Seconds { get; set; }
}
