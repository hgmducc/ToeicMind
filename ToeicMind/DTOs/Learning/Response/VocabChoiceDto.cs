namespace ToeicMind.DTOs.Learning.Response;

public class VocabChoiceDto
{
    public int VocabId { get; set; }
    public string Lemma { get; set; } = string.Empty;
    public string PosCode { get; set; } = string.Empty;
    public string MeaningVi { get; set; } = string.Empty;
}
