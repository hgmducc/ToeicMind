namespace ToeicMind.DTOs.Learning.Response;

// URL đã ký, có thời hạn
public class PlayMediaDto
{
    public int MediaId { get; set; }
    public int? ClipId { get; set; }
    public string MediaType { get; set; } = string.Empty;
    public string? AltText { get; set; }
    public byte SortOrder { get; set; }
    public string Url { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
}
