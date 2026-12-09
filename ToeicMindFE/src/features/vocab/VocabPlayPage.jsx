import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { EmptyState, ErrorState, Loading } from '../../components/ui/Feedback.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { useStoredState } from '../../hooks/useStoredState.js'
import { LearnSettings } from './components/LearnSettings.jsx'
import { VocabModeNav } from './components/VocabModeNav.jsx'
import { MODE_IDS, isModeId } from './engine/modeCatalog.js'
import {
  WORD_COUNTS,
  configToQuery,
  loadSession,
  parseConfig,
  scopeQuery,
} from './services/sessionLoader.js'
import VocabSession from './VocabSession.jsx'

// Lựa chọn trên URL được ưu tiên; thiếu thì dùng lựa chọn đã nhớ ở máy này.
function useConfig(params, storedModes, storedCount) {
  const query = params.toString()
  return useMemo(() => {
    const config = parseConfig(new URLSearchParams(query))
    const modes = Array.isArray(storedModes) ? storedModes.filter(isModeId) : []
    if (!params.has('modes') && modes.length >= 2) config.modeIds = modes
    if (!params.has('n') && WORD_COUNTS.includes(storedCount)) config.count = storedCount
    return config
  }, [query]) // eslint-disable-line react-hooks/exhaustive-deps
}

export default function VocabPlayPage() {
  useDocumentTitle('Học từ vựng')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [storedModes, setStoredModes] = useStoredState('toeicmind_fe_vocab_modes', MODE_IDS)
  const [storedCount, setStoredCount] = useStoredState('toeicmind_fe_vocab_count', WORD_COUNTS[1])
  const [autoSpeak, setAutoSpeak] = useStoredState('toeicmind_fe_vocab_autospeak', true)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const config = useConfig(params, storedModes, storedCount)
  const { data, error, loading, reload } = useAsync(
    () => loadSession(config),
    [configToQuery(config)],
  )

  const scope = scopeQuery(config.scope)
  const homeLink = config.scope.userSetId
    ? `/vocab/mine?set=${config.scope.userSetId}`
    : config.scope.mine
      ? '/vocab/mine'
      : config.scope.examSetId
        ? `/vocab?set=${config.scope.examSetId}`
        : '/vocab'
  const wordsLink = `/vocab/words${scope ? `?${scope}` : ''}`

  function apply({ modeIds, count, autoSpeak: voice }) {
    setSettingsOpen(false)
    setAutoSpeak(voice)
    const changed = modeIds.join() !== config.modeIds.join() || count !== config.count
    if (!changed) return
    setStoredModes(modeIds)
    setStoredCount(count)
    navigate(`/vocab/play?${configToQuery({ ...config, modeIds, count })}`)
  }

  const header = (
    <>
      <VocabModeNav current="learn" scope={config.scope} />
      <button
        type="button"
        className="btn btn-outline btn-sm"
        aria-label="Tùy chọn học"
        onClick={() => setSettingsOpen(true)}
      >
        <Icon name="list" size={15} />
        Tùy chọn
      </button>
    </>
  )
  const settings = settingsOpen && (
    <LearnSettings
      modeIds={config.modeIds}
      count={config.count}
      autoSpeak={autoSpeak}
      onClose={() => setSettingsOpen(false)}
      onApply={apply}
    />
  )

  if (loading) return <Loading label="Đang chuẩn bị lượt học…" />
  if (error) return <ErrorState error={error} onRetry={reload} backTo={homeLink} />
  if (!data.items.length) {
    return (
      <div className="lc-session">
        <div className="lc-top">
          <Link className="btn btn-outline btn-sm" to={homeLink}>
            <Icon name="chevron-left" size={14} />
            Quay lại
          </Link>
          {header}
        </div>
        <EmptyState
          title="Chưa có từ để học"
          action={
            <>
              {config.src !== 'PRACTICE' && (
                <Link
                  className="btn btn-primary"
                  to={`/vocab/play?${configToQuery({ ...config, src: 'PRACTICE' })}`}
                >
                  <Icon name="refresh" size={15} />
                  Luyện tự do phạm vi này
                </Link>
              )}
              <Link className="btn btn-outline" to={wordsLink}>
                Xem từ
              </Link>
              <Link className="btn btn-outline" to={homeLink}>
                Quay lại
              </Link>
            </>
          }
        >
          {config.scope.userSetId
            ? 'Bộ từ này chưa có từ đến hạn ôn hay từ mới. Bạn vẫn luyện tự do được (không đổi lịch ôn); từ tự thêm chỉ xem được trong bộ.'
            : config.src === 'REVIEW'
              ? 'Chưa có từ nào đến hạn ôn trong phạm vi này.'
              : config.src === 'NEW'
                ? 'Bạn đã học hết từ mới trong phạm vi này.'
                : 'Không có từ đến hạn và không còn từ mới trong phạm vi này.'}
        </EmptyState>
        {settings}
      </div>
    )
  }
  return (
    <>
      <VocabSession
        key={data.id}
        prepared={data}
        config={config}
        autoSpeak={autoSpeak}
        onRestart={reload}
        header={header}
        homeLink={homeLink}
        wordsLink={wordsLink}
      />
      {settings}
    </>
  )
}
