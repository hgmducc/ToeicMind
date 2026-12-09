namespace ToeicMind.DTOs.Learning.Response;

public class DictationPartCardDto
{
    public byte PartNo { get; set; }
    public string PartName { get; set; } = string.Empty;
    public int ItemCount { get; set; }
    public int ClipCount { get; set; }
    public int PracticedItems { get; set; }
    public int NeedsPracticeItems { get; set; }

    // NEW, IN_PROGRESS, DONE
    public string Status { get; set; } = string.Empty;
}
