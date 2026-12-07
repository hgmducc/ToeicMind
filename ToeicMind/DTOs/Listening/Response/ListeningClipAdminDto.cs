namespace ToeicMind.DTOs.Listening.Response;

public class ListeningClipAdminDto
{
    public int ClipId { get; set; }
    public short SeqNo { get; set; }
    public string ClipRole { get; set; } = string.Empty;
    public string? Speaker { get; set; }
    public string TranscriptEn { get; set; } = string.Empty;
    public string? TranslationVi { get; set; }
    public int? MediaId { get; set; }
}
