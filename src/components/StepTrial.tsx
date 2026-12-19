import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Footprints } from 'lucide-react'
import './step-trial.css'

// Yishun Study, tables 3 and 4. Mean step length (cm) and percentage of height for men and women.
const reference = [
  ['21–30', 62.95, 36, 59.67, 37],
  ['31–40', 60.96, 36, 59.53, 38],
  ['41–50', 61.35, 37, 58.84, 37],
  ['51–60', 61.16, 36, 57.95, 37],
  ['61–65', 60.63, 36, 56.87, 37],
  ['66–70', 59.73, 36, 55.31, 36],
  ['71–75', 54.15, 33, 52.54, 34],
  ['76–80', 51.34, 32, 47.87, 32],
  ['81–90', 45.35, 28, 46.39, 31],
] as const

function suggestedLength(age: string, sex: string, height: number) {
  const group = reference.find(([band]) => band === age)
  const average = (male: number, female: number) =>
    sex === 'm' ? male : sex === 'f' ? female : (male + female) / 2
  if (height) {
    const percent = group ? average(group[2], group[4]) : average(34, 36)
    return Math.round((height * percent) / 100)
  }
  return group ? Math.round(average(group[1], group[3])) : 65
}

function isInvalid(text: string, min: number, max: number) {
  return text !== '' && (!/^\d+$/.test(text) || Number(text) < min || Number(text) > max)
}

function TrialFields({ zh }: { zh: boolean }) {
  const [age, setAge] = useState('')
  const [sex, setSex] = useState('')
  const [height, setHeight] = useState('')
  const [measured, setMeasured] = useState('')
  const outside = age === 'outside'
  const invalidHeight = !measured && !outside && isInvalid(height, 120, 220)
  const invalidStep = isInvalid(measured, 25, 130)
  let hint = ''
  if (invalidStep) {
    hint = zh ? '步长请填写 25 至 130 厘米之间的整数。' : 'Enter a step length in whole centimetres, from 25 to 130.'
  } else if (invalidHeight) {
    hint = zh ? '身高请填写 120 至 220 厘米之间的整数。' : 'Enter your height in whole centimetres, from 120 to 220.'
  } else if (sex && !age && !height && !measured) {
    hint = zh ? '请再选年龄段或填写身高。仅凭性别无法估算。' : 'Add an age range or height. Sex alone cannot estimate step length.'
  } else if (outside && !measured) {
    hint = zh ? '此年龄段请直接填写实测步长。' : 'For this age group, please enter a measured step length.'
  }
  const length = measured ? Number(measured) : suggestedLength(age, sex, Number(height))
  const steps = hint ? 0 : Math.round(260 / length)
  const source = measured
    ? zh ? '实测' : 'Measured'
    : age || height
      ? zh ? '估算' : 'Estimated'
      : zh ? '默认' : 'Default'

  return (
    <>
      <div className="walk-questions">
        <p>
          {zh
            ? '选填年龄段或身高，试算到门口的步数。填入实测步长后，会优先用这个数值。'
            : 'Try an age range or height. If you enter a measured step length, it takes priority.'}
        </p>
        <div className="walk-inputs">
          <label>
            {zh ? '年龄段' : 'Age range'}
            <select autoComplete="off" value={age} onChange={(e) => setAge(e.target.value)}>
              <option value="">{zh ? '不填写' : 'Skip'}</option>
              {reference.map(([band]) => (
                <option key={band} value={band}>
                  {band}{zh && ' 岁'}
                </option>
              ))}
              <option value="outside">{zh ? '其他年龄段' : 'Outside 21–90'}</option>
            </select>
          </label>
          <label>
            {zh ? '性别' : 'Sex'}
            <select autoComplete="off" value={sex} onChange={(e) => setSex(e.target.value)}>
              <option value="">{zh ? '不填写' : 'Skip'}</option>
              <option value="f">{zh ? '女' : 'Female'}</option>
              <option value="m">{zh ? '男' : 'Male'}</option>
            </select>
          </label>
          <label>
            {zh ? '身高（厘米）' : 'Height (cm)'}
            <input
              inputMode="numeric"
              autoComplete="off"
              placeholder="120–220"
              value={height}
              aria-invalid={invalidHeight}
              aria-describedby={invalidHeight ? 'walk-status' : undefined}
              onChange={(e) => setHeight(e.target.value.normalize('NFKC').trim())}
            />
          </label>
          <label>
            {zh ? '实测步长（厘米）' : 'Measured step (cm)'}
            <input
              inputMode="numeric"
              autoComplete="off"
              placeholder="25–130"
              value={measured}
              aria-invalid={invalidStep}
              aria-describedby={invalidStep ? 'walk-status' : undefined}
              onChange={(e) => setMeasured(e.target.value.normalize('NFKC').trim())}
            />
          </label>
        </div>
        <p className="walk-note">
          {zh
            ? '网页不会上传或保存填写内容，收起即清空。首次打开 App 可跳过设置，只在本机保存你确认的步长。'
            : 'This demo clears your answers when closed and never sends or saves them. In the app, setup is optional. Only the step length you confirm is saved on your device.'}
        </p>
      </div>
      <div className="walk-output">
        <h3>{zh ? '这 2.6 米，你大约要走几步？' : 'How many steps for the same 2.6 m?'}</h3>
        <div role="status" id="walk-status" aria-atomic="true">
          {hint ? (
            <p>{hint}</p>
          ) : (
            <>
              <strong>{zh ? `约 ${steps} 步` : `About ${steps} steps`}</strong>
              <span>{zh ? `${source}每步 ${length} 厘米` : `${source} · ${length} cm per step`}</span>
              <div className="walk-path" aria-hidden="true">
                {Array.from({ length: steps }, (_, i) => (
                  <svg key={i} width="22" height="14" viewBox="0 0 22 14" fill="currentColor">
                    <path d="M7 3.8C10 3.7 12.4 1 16 1c3 0 5 1.8 5 4.5 0 4-4.3 7-8.6 7L7 11Z M5 4v7c-2.8 0-4-1.6-4-3.5S2.2 4 5 4Z" />
                  </svg>
                ))}
              </div>
            </>
          )}
        </div>
        <p className="walk-note">
          {zh
            ? '参考 21 至 90 岁人群的步态数据。仅估算水平直线距离，未考虑转弯和绕障。'
            : 'Based on adults aged 21–90. Estimates cover a straight, horizontal distance and exclude turns and detours.'}
          {' '}
          <a href="https://doi.org/10.2147/CIA.S270407" target="_blank" rel="noopener noreferrer">
            Yishun Study{zh ? ' 表 3、4' : ', tables 3–4'}
          </a>
        </p>
      </div>
    </>
  )
}

export default function StepTrial({ zh }: { zh: boolean }) {
  const [expanded, setExpanded] = useState(() => window.location.hash === '#steps')
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (expanded) panel.current?.scrollIntoView({ block: 'nearest' })
  }, [expanded])
  return (
    <>
      <button
        type="button"
        id="steps"
        tabIndex={0}
        className="walk-toggle"
        aria-expanded={expanded}
        aria-controls="walk-trial"
        onClick={() => setExpanded(!expanded)}
      >
        <Footprints size={18} />
        {expanded ? (zh ? '收起并清空' : 'Close and clear') : zh ? '试算我的步数' : 'Estimate my steps'}
        <ChevronDown size={17} />
      </button>
      <div id="walk-trial" className="walk-panel" hidden={!expanded} ref={panel}>
        {expanded && <TrialFields zh={zh} />}
      </div>
    </>
  )
}
