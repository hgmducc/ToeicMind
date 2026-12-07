namespace ToeicMind.DTOs.Learning.Response;

// Kind: NEW, REVIEW, CHECK
public class VocabCardDto
{
    public VocabWordDto Word { get; set; } = null!;
    public string Kind { get; set; } = "NEW";
    public List<VocabContextDto> Contexts { get; set; } = [];
    public int[] PreviewMinutes { get; set; } = [];
}
