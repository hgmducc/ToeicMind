using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Learning.Request;

// CardKey: level-N, cat-N, all, grammar; Pick: NEW, WRONG, ALL
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class StartBankAttemptRequestDto
{
    [Range(1, 7)]
    public byte PartNo { get; set; }

    [
        Required,
        RegularExpression(
            "^((level|cat)-[0-9]{1,9}|all|grammar)$",
            ErrorMessage = "CardKey có dạng level-N, cat-N, all hoặc grammar"
        )
    ]
    public string CardKey { get; set; } = string.Empty;

    [Required, RegularExpression("^(NEW|WRONG|ALL)$", ErrorMessage = "Pick chỉ nhận NEW, WRONG hoặc ALL")]
    public string Pick { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int? CategoryId { get; set; }

    [Range(1, 255)]
    public byte? LevelNo { get; set; }
}
