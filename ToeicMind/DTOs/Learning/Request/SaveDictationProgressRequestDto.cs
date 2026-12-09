using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Learning.Request;

// Mode: HIDE_SOME, HIDE_ALL, FLIP, SHADOW (không có độ chính xác)
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class SaveDictationProgressRequestDto
{
    [
        Required,
        RegularExpression(
            "^(HIDE_SOME|HIDE_ALL|FLIP|SHADOW)$",
            ErrorMessage = "Mode chỉ nhận HIDE_SOME, HIDE_ALL, FLIP hoặc SHADOW"
        )
    ]
    public string Mode { get; set; } = string.Empty;

    [Range(0, 100)]
    public decimal? AccuracyPercent { get; set; }
}
