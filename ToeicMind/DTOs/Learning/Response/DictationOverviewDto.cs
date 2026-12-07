namespace ToeicMind.DTOs.Learning.Response;

public class DictationOverviewDto
{
    public int TotalItems { get; set; }
    public int TotalClips { get; set; }
    public int PracticedItems { get; set; }
    public int NeedsPracticeItems { get; set; }
    public int StandaloneItems { get; set; }
    public List<DictationSetDto> Sets { get; set; } = [];
}
