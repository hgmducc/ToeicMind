using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Vip.Request;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class CreateOrderRequestDto
{
    [Required, MaxLength(30)]
    public string PlanCode { get; set; } = string.Empty;
}
