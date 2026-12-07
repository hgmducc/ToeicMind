namespace ToeicMind.DTOs.Learning.Response;

public class DictationClipDto
{
    public int ClipId { get; set; }
    public short Seq { get; set; }
    public string Role { get; set; } = string.Empty;
    public string? Speaker { get; set; }
    public string TranscriptEn { get; set; } = string.Empty;
    public string? TranslationVi { get; set; }
    public double? DurationSeconds { get; set; }
    public List<PlayMediaDto> Audio { get; set; } = [];
}
