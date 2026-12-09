import { Link, useSearchParams } from 'react-router-dom'
import { Pill, ProgressBar, VipPill } from '../../components/ui/Badges.jsx'
import { ChipLink, PageHero } from '../../components/ui/Controls.jsx'
import { EmptyState, ErrorState, Loading } from '../../components/ui/Feedback.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { percent } from '../../lib/format.js'
import { VocabTabs } from './components/VocabTabs.jsx'
import { getVocabOverview, getVocabSetExams } from './services/vocabApi.js'

// Tiến độ của một đề (không gộp chung mọi bộ).
const Progress = ({ learned, mastered, due, total }) => (
  <div className="vh-progress">
    <ProgressBar value={percent(learned, total)} label={`${learned}/${total} từ đã học`} />
    <p className="muted small">
      {learned}/{total} đã học · {mastered} đã thuộc
      {due ? (
        <>
          {' '}
          · <b className="bad-text">{due} đến hạn ôn</b>
        </>
      ) : null}
    </p>
  </div>
)

function ExamCard({ exam, setId, setName }) {
  const base = `examSetId=${setId}&examId=${exam.examId}`
  return (
    <article className="exam-card vh-exam">
      <p>
        <Pill tone="accent">{setName}</Pill> <VipPill locked={exam.isLocked} />
      </p>
      <h3>{exam.title}</h3>
      <p className="muted small">{exam.wordCount} từ vựng</p>
      <Progress
        learned={exam.learnedCount}
        mastered={exam.masteredCount}
        due={exam.dueCount}
        total={exam.wordCount}
      />
      {exam.parts.length > 1 && (
        <nav className="vh-parts" aria-label={`Các Part của ${exam.title}`}>
          {exam.parts.map((part) => (
            <Link
              key={part.partNo}
              className="vh-part"
              to={`/vocab/words?${base}&partNo=${part.partNo}`}
              title={`${part.partName}: ${part.learnedCount}/${part.wordCount} từ đã học`}
            >
              Part {part.partNo}
              <span className="muted">
                {part.learnedCount}/{part.wordCount}
              </span>
            </Link>
          ))}
        </nav>
      )}
      <div className="exam-card-actions vh-actions">
        <Link className="btn btn-outline btn-sm" to={`/vocab/words?${base}`}>
          <Icon name="eye" size={14} />
          Xem từ
        </Link>
        <Link className="btn btn-primary btn-sm" to={`/vocab/play?${base}`}>
          <Icon name="book" size={14} />
          Học
        </Link>
      </div>
    </article>
  )
}

function ExamList({ set }) {
  const { data, error, loading, reload } = useAsync(
    () => getVocabSetExams(set.examSetId),
    [set.examSetId],
  )
  if (loading) return <Loading />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!data.length) {
    return (
      <div className="card">
        <EmptyState>Bộ đề này chưa có từ vựng.</EmptyState>
      </div>
    )
  }
  return (
    <div className="exam-grid">
      {data.map((exam) => (
        <ExamCard key={exam.examId} exam={exam} setId={set.examSetId} setName={set.name} />
      ))}
    </div>
  )
}

export default function VocabHomePage() {
  useDocumentTitle('Từ vựng')
  const [params] = useSearchParams()
  const { data: overview, error, loading, reload } = useAsync(getVocabOverview, [])
  if (loading) return <Loading />
  if (error) return <ErrorState error={error} onRetry={reload} />
  const setId = Number(params.get('set')) || overview.sets[0]?.examSetId || 0
  const set = overview.sets.find((entry) => entry.examSetId === setId) || overview.sets[0]

  return (
    <div className="stack">
      <PageHero
        icon="book"
        eyebrow="Lặp lại ngắt quãng"
        title={
          <>
            Chinh phục <em>Từ vựng TOEIC</em>
          </>
        }
      >
        Lật thẻ để hệ thống phân loại từ, rồi luyện đúng những từ bạn chưa chắc. Từ dễ được kiểm tra
        lại ở những lần học sau.
      </PageHero>
      <VocabTabs current="learn" />

      {!overview.sets.length ? (
        <div className="card">
          <EmptyState>Chưa có từ vựng nào gắn với đề thi đã xuất bản.</EmptyState>
        </div>
      ) : (
        <>
          <nav className="chip-row" aria-label="Bộ từ vựng">
            {overview.sets.map((entry) => (
              <ChipLink
                key={entry.examSetId}
                to={`/vocab?set=${entry.examSetId}`}
                active={entry.examSetId === set.examSetId}
              >
                {entry.name}
                {entry.isLocked && <VipPill />}
              </ChipLink>
            ))}
          </nav>

          {set.isLocked && (
            <p className="muted small">
              <Pill tone="warning">VIP</Pill> Bộ từ vựng này dành cho tài khoản VIP.{' '}
              <Link className="text-link" to="/vip">
                Nâng cấp VIP
              </Link>
            </p>
          )}
          <ExamList set={set} />
        </>
      )}
    </div>
  )
}
