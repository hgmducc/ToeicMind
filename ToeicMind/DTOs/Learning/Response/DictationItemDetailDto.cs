namespace ToeicMind.DTOs.Learning.Response;

public class DictationItemDetailDto
{
    public DictationItemDto Item { get; set; } = new();
    public List<DictationClipDto> Clips { get; set; } = [];
    public string? GroupTranslationVi { get; set; }
}
