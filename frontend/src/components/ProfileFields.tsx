import { GENDERS, OCCUPATIONS, STATES } from '../constants'
import { useLang } from '../context/LangContext'
import type { TKey } from '../lib/i18n'
import type { FormErrors, ProfileFormState } from '../lib/profileForm'


interface Props {
  value: ProfileFormState
  onChange: (next: ProfileFormState) => void
  errors?: FormErrors
  idPrefix: string
}

export default function ProfileFields({ value, onChange, errors = {}, idPrefix }: Props) {
  const { t } = useLang()
  const set = (k: keyof ProfileFormState) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value })
  const id = (n: string) => `${idPrefix}-${n}`

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor={id('age')}>{t('field_age')}</label>
        <input id={id('age')} className="field" inputMode="numeric" value={value.age} onChange={set('age')} aria-invalid={Boolean(errors.age)} />
        {errors.age && <p className="mt-1 text-sm text-red-700">{t(errors.age as TKey)}</p>}
      </div>
      <div>
        <label className="label" htmlFor={id('gender')}>{t('field_gender')}</label>
        <select id={id('gender')} className="field" value={value.gender} onChange={set('gender')}>
          <option value="">{t('not_specified')}</option>
          {GENDERS.map((g) => <option key={g} value={g}>{t(`opt_${g}` as TKey)}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={id('state')}>{t('field_state')}</label>
        <select id={id('state')} className="field" value={value.state} onChange={set('state')}>
          <option value="">{t('not_specified')}</option>
          {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={id('occupation')}>{t('field_occupation')}</label>
        <select id={id('occupation')} className="field" value={value.occupation} onChange={set('occupation')}>
          <option value="">{t('not_specified')}</option>
          {OCCUPATIONS.map((o) => <option key={o} value={o}>{t(`occ_${o}` as TKey)}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={id('income')}>{t('field_annual_income')}</label>
        <input id={id('income')} className="field" inputMode="numeric" value={value.annual_income} onChange={set('annual_income')} aria-invalid={Boolean(errors.annual_income)} />
        {errors.annual_income && <p className="mt-1 text-sm text-red-700">{t(errors.annual_income as TKey)}</p>}
      </div>
      <div>
        <label className="label" htmlFor={id('land')}>{t('field_owns_land')}</label>
        <select id={id('land')} className="field" value={value.owns_land} onChange={set('owns_land')}>
          <option value="">{t('not_specified')}</option>
          <option value="yes">{t('opt_yes')}</option>
          <option value="no">{t('opt_no')}</option>
        </select>
      </div>
    </div>
  )
}
