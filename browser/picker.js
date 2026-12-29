// Observe the web picker only. The page owns pointer capture, focus and commits.
(() => {
  'use strict'
  const trigger = 'button[data-composer-navigation-target="reasoning"]'
  const blocked = ':disabled, [aria-disabled="true"], [data-disabled]:not([data-disabled="false"]), [data-locked="true"], [data-lock-reason]'
  const controls = new Map()
  const aliases = new Map()
  for (const [key, effort, ...labels] of [
    ['low', 'Instant', 'none', '即时', '即時', '即时回复', '即時回覆'],
    ['low', 'Low', 'light', '轻度', '輕度', '低'],
    ['medium', 'Medium', '中', '中等'],
    ['high', 'High', '高'],
    ['xhigh', 'XHigh', 'extrahigh', 'veryhigh', '极高', '極高', '超高'],
    ['max', 'Max', '最大', '最高'],
    ['ultra', 'Pro'],
    ['ultra', 'Ultra']
  ]) {
    for (const token of [effort, ...labels]) aliases.set(normalize(token), {key, effort})
  }

  function normalize(text) {
    return text?.toLowerCase().replace(/[\s_-]+/g, '')
  }

  function level(text) {
    return aliases.get(normalize(text))
  }

  function mark(element, key) {
    if (!element || element.dataset.longniang === key) return
    if (key) element.dataset.longniang = key
    else element.removeAttribute('data-longniang')
  }

  function markButton(button, selection) {
    mark(button, selection?.key)
    if (!selection) button.style.removeProperty('--ln-effort')
    else button.style.setProperty('--ln-effort', '"（' + selection.effort + '）"')
  }

  function closedLevel(button) {
    const model = button.querySelector('[data-model-selection-label]')
    if (!/^gpt-\d/i.test(model?.dataset.modelSelectionLabel)) return
    const label = button.querySelector('[data-reasoning-effort], [data-model-selection-label] + span.text-secondary')
    const effort = button.dataset.selectedReasoningEffort || label?.dataset.reasoningEffort
    return level(effort || label?.textContent)
  }

  function readPicker(menu, previous) {
    if (!menu?.matches('[role="menu"]:not([data-state="closed"])')) return
    const view = menu.querySelector('[data-model-picker-view="simple"]')
    if (!view || view.matches(blocked)) return
    const sliders = view.querySelectorAll('[data-model-picker-power-slider]')
    const slider = sliders[0]
    if (sliders.length !== 1 || slider.closest('[data-active="false"], [aria-hidden="true"]') ||
        slider.closest(blocked)) return

    // On a mixed slider the fourth stop can be Astra Light. The number
    // of filled ticks only identifies which tick to inspect.
    const rails = slider.querySelectorAll('[data-reasoning-slider]')
    const rail = rails[0]
    if (rails.length !== 1) return
    const ticks = rail.querySelectorAll('[data-selected]')
    const thumb = rail.querySelector('[role="slider"]')
    if (!ticks.length || ticks[0].parentElement.childElementCount !== ticks.length ||
        !thumb || thumb.matches(blocked) || !thumb.hasAttribute('aria-valuemin') ||
        !thumb.hasAttribute('aria-valuemax')) return
    const min = Number(thumb.getAttribute('aria-valuemin'))
    if (Number(thumb.getAttribute('aria-valuemax')) - min !== ticks.length - 1) return
    let count = 0
    for (const [i, tick] of ticks.entries()) {
      if (tick.parentElement !== ticks[0].parentElement) return
      if (tick.dataset.selected === 'true' && count === i) count++
      else if (tick.dataset.selected !== 'false') return
    }
    const tick = ticks[count - 1]
    if (!tick || tick.closest(blocked)) return

    const header = view.querySelector('[data-model-picker-view-toggle]')
    const label = header?.querySelector('[data-power-disabled]') || header?.querySelector('[data-reasoning-effort]')
    if (label?.dataset.powerDisabled === 'true' || header?.matches(blocked)) return
    const model = header?.querySelector('[data-model-selection-label]')?.dataset.modelSelectionLabel
    // A preview can clear the model ID. Never carry identity across sliders.
    if (model ? !/^gpt-\d/i.test(model) : previous?.slider !== slider) return

    // The heading follows a drag even while the button and aria-valuenow
    // still describe the old selection. Only trust a position-matched fallback.
    let text = tick.dataset.reasoningEffort || label?.dataset.reasoningEffort || label?.textContent.trim()
    if (!text && count === ticks.length && view.querySelector('[data-ultra-warning-visible="true"]')) text = 'ultra'
    if (!text && thumb.hasAttribute('aria-valuenow') && Number(thumb.getAttribute('aria-valuenow')) === min + count - 1) {
      text = thumb.getAttribute('aria-valuetext')
    }
    if (!text) {
      const status = slider.parentElement.querySelector('[role="status"]')?.textContent || ''
      const parts = status.match(/^([^,，]+)[,，]\s*(?:第\s*|item\s+)?(\d+)\s*(?:[项項][,，]\s*共\s*|of\s+)(\d+)/i)
      if (parts && Number(parts[2]) === count && Number(parts[3]) === ticks.length) text = parts[1]
    }
    const selection = level(text)
    if (selection) return {
      view, slider, ...selection, rail, ticks, thumb,
      held: !!slider.querySelector('[data-dragging="true"], [data-pointer-down="true"]'),
      locked: Array.from(ticks).some(t=>t.matches(blocked))
    }
  }

  function bind(button) {
    let menu, previous, effects
    const observer = new MutationObserver(() => refresh(true))
    const options = {
      subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ['data-selected', 'data-locked', 'data-disabled', 'data-lock-reason', 'disabled',
        'aria-disabled', 'data-active', 'aria-hidden', 'data-state', 'data-power-disabled',
        'data-model-picker-view', 'data-model-selection-label', 'aria-valuemin', 'aria-valuemax',
        'aria-valuenow', 'aria-valuetext', 'data-ultra-warning-visible', 'data-reasoning-effort',
        'aria-expanded', 'aria-controls', 'data-selected-reasoning-effort', 'data-reduced-motion',
        'data-dragging', 'data-pointer-down']
    }
    // The button and the menu can be in different DOM subtrees.
    function refresh(changed = false) {
      const id = button.getAttribute('aria-controls')
      const next = button.ariaExpanded === 'true' && id ? document.getElementById(id) : null
      if (next !== menu) {
        observer.disconnect()
        observer.observe(button, options)
        menu = next
        if (menu) observer.observe(menu, options)
        mark(previous?.view)
        previous = undefined
        changed = true
      }
      if (changed) render()
    }
    function render() {
      const raw = button.dataset.selectedReasoningEffort
      const usable = !button.matches(blocked) && (!raw || level(raw))
      const next = usable ? readPicker(menu, previous) : undefined
      if (previous?.view !== next?.view) mark(previous?.view)
      mark(next?.view, next?.key)
      markButton(button, usable && button.ariaExpanded === 'false' ? closedLevel(button) : next)
      const stage = next?.slider.parentElement
      if (effects && !effects.attachedTo(stage)) {
        effects.dispose()
        effects = undefined
      }
      if (stage) {
        effects ??= longniangEffects(stage)
        effects.select(next, next.view.dataset.reducedMotion==='true')
      }
      previous = next
    }
    refresh()
    return {
      refresh,
      dispose() {
        observer.disconnect()
        effects?.dispose()
        mark(previous?.view)
        markButton(button)
      }
    }
  }

  // Discover new composers, including SPA navigation. Text and attribute
  // observation is limited to each button and its own menu.
  function discover(root) {
    if (root.matches(trigger) && !controls.has(root)) controls.set(root, bind(root))
    for (const button of root.querySelectorAll(trigger)) {
      if (!controls.has(button)) controls.set(button, bind(button))
    }
  }
  new MutationObserver(records => {
    for (const [button, binding] of controls) {
      if (!button.isConnected || !button.matches(trigger)) {
        binding.dispose()
        controls.delete(button)
      } else binding.refresh()
    }
    for (const record of records) {
      if (record.type === 'attributes') discover(record.target)
      for (const node of record.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE && node.isConnected) discover(node)
      }
    }
  }).observe(document.body, {subtree:true, childList:true, attributes:true,
    attributeFilter:['data-composer-navigation-target']})
  discover(document.body)
})()
