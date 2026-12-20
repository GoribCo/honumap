'use client'

import Icon from './Icon'
import { useI18n } from './I18n'
import { toggleFavourite, useFavourites } from '@/lib/favourites'

export default function Heart({ id, className = '' }: { id: string; className?: string }) {
  const { t } = useI18n()
  const on = useFavourites().includes(id)
  return <button type="button" aria-pressed={on} aria-label={t('favourite.button')} title={t('favourite.button')} onClick={() => toggleFavourite(id)} className={`icon-button ${on ? 'text-bad-text [&_svg]:fill-current' : ''} ${className}`}><Icon name="heart" /></button>
}
