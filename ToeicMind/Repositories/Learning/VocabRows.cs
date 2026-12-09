namespace ToeicMind.Repositories.Learning;

public record VocabWordRow(
    int VocabId,
    string Lemma,
    string PosCode,
    string? IpaUs,
    string? IpaUk,
    string CefrLevel,
    string MeaningVi,
    string? DefinitionEn
);

public record VocabLinkRow(int VocabId, int ExamId, byte PartNo);

public record VocabExamRow(int ExamId, int ExamSetId, string ExamCode, string Title, string SetName, bool VocabVip);

public record VocabContextRow(
    int VocabId,
    string? SurfaceForm,
    string? MeaningVi,
    string? ExampleEn,
    string? ExampleVi
);
