(function(){
  'use strict';

  const dialog = document.getElementById('interaction-dialog');
  const cancel = document.getElementById('interaction-dialog-cancel');
  const alternative = document.getElementById('interaction-dialog-alternative');
  const confirmButton = document.getElementById('interaction-dialog-confirm');
  const dock = document.querySelector('.spine');
  const calculator = document.getElementById('calc-fab');
  let activePopover;
  let positionFrame;
  let dialogRequest;

  function closePopover(restoreFocus = false){
    if(!activePopover) return;
    const {panel, trigger} = activePopover;
    activePopover = null;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if(restoreFocus) trigger.focus({preventScroll:true});
  }

  function positionPopover(){
    if(!activePopover) return;
    const {panel, trigger} = activePopover;
    const viewport = window.visualViewport;
    const styles = getComputedStyle(document.documentElement);
    const inset = side => parseFloat(styles.getPropertyValue('--interaction-safe-' + side)) || 0;
    const viewportLeft = viewport?.offsetLeft || 0;
    const viewportTop = viewport?.offsetTop || 0;
    const left = viewportLeft + inset('left') + 10;
    const right = viewportLeft + (viewport?.width || innerWidth) - inset('right') - 10;
    const top = viewportTop + inset('top') + 8;
    const bottom = viewportTop + (viewport?.height || innerHeight) - inset('bottom') - 8;
    const anchor = trigger.getBoundingClientRect();
    if(anchor.bottom <= top || anchor.top >= bottom || anchor.right <= left || anchor.left >= right){
      closePopover();
      return;
    }
    panel.style.maxWidth = Math.max(0, right - left) + 'px';
    const width = panel.offsetWidth;
    const x = Math.max(left, Math.min(anchor.right - width, right - width));
    let limit = bottom;
    for(const control of [dock, calculator]){
      if(!control.getClientRects().length) continue;
      const rect = control.getBoundingClientRect();
      if(rect.top >= anchor.bottom && rect.left < x + width && rect.right > x){
        limit = Math.min(limit, rect.top - 8);
      }
    }
    const below = limit - anchor.bottom - 7;
    const above = anchor.top - top - 7;
    const placeAbove = below < 170 && above > below;
    panel.style.maxHeight = Math.max(0, Math.floor(placeAbove ? above : below)) + 'px';
    panel.style.left = x + 'px';
    panel.style.top = (placeAbove ? anchor.top - 7 - panel.offsetHeight : anchor.bottom + 7) + 'px';
  }

  function schedulePosition(){
    if(activePopover && !positionFrame){
      positionFrame = requestAnimationFrame(() => {
        positionFrame = 0;
        positionPopover();
      });
    }
  }

  function bindPopover(triggerId, onOpen){
    const trigger = document.getElementById(triggerId);
    const panel = document.getElementById(trigger.getAttribute('aria-controls'));
    trigger.addEventListener('click', () => {
      if(activePopover?.panel === panel){
        closePopover(true);
        return;
      }
      closePopover();
      if(onOpen) onOpen();
      panel.hidden = false;
      activePopover = {panel, trigger};
      trigger.setAttribute('aria-expanded', 'true');
      positionPopover();
      if(activePopover) panel.focus({preventScroll:true});
    });
    panel.querySelector('[data-popover-close]').addEventListener('click', () => closePopover(true));
  }

  document.addEventListener('pointerdown', event => {
    if(activePopover && !activePopover.panel.contains(event.target) && !activePopover.trigger.contains(event.target)){
      closePopover();
    }
  }, true);
  document.addEventListener('focusin', event => {
    if(activePopover && !activePopover.panel.contains(event.target) && !activePopover.trigger.contains(event.target)){
      closePopover();
    }
  });
  document.addEventListener('keydown', event => {
    if(!activePopover) return;
    if(event.key === 'Escape'){
      event.preventDefault();
      event.stopPropagation();
      closePopover(true);
    } else if(event.key === 'Tab'){
      const {panel} = activePopover;
      const buttons = Array.from(panel.querySelectorAll('button:not([disabled])')).filter(button => button.getClientRects().length);
      const focused = document.activeElement;
      if(event.shiftKey ? focused === panel || focused === buttons[0] : focused === buttons.at(-1)){
        closePopover(true);
      }
    }
  }, true);
  window.addEventListener('scroll', schedulePosition, {capture:true, passive:true});
  window.addEventListener('resize', schedulePosition);
  window.visualViewport?.addEventListener('scroll', schedulePosition);
  window.visualViewport?.addEventListener('resize', schedulePosition);

  function ask({title, message, action, destructive = false, alternativeAction, notice = false, origin}){
    if(dialogRequest) return Promise.resolve('cancel');
    closePopover(true);
    dialog.setAttribute('role', destructive ? 'alertdialog' : 'dialog');
    document.getElementById('interaction-dialog-title').textContent = title;
    document.getElementById('interaction-dialog-description').textContent = message;
    document.getElementById('interaction-dialog-warning').hidden = !destructive;
    document.getElementById('interaction-dialog-info').hidden = destructive;
    cancel.hidden = notice;
    alternative.hidden = !alternativeAction;
    alternative.textContent = alternativeAction || '';
    alternative.classList.toggle('btn-danger', destructive && !!alternativeAction);
    confirmButton.textContent = action;
    confirmButton.classList.toggle('btn-black', !destructive);
    confirmButton.classList.toggle('btn-danger', destructive);
    dialog.returnValue = 'cancel';
    const opener = origin || document.activeElement;
    return new Promise(resolve => {
      dialogRequest = {resolve, opener};
      dialog.showModal();
      (notice ? confirmButton : cancel).focus({preventScroll:true});
    });
  }

  dialog.addEventListener('close', () => {
    if(!dialogRequest) return;
    const {resolve, opener} = dialogRequest;
    dialogRequest = null;
    if(opener?.getClientRects().length) opener.focus({preventScroll:true});
    resolve(dialog.returnValue);
  });

  window.trackrInteractions = {
    bindPopover,
    closePopover,
    positionPopover: schedulePosition,
    ask,
    hasOpenDialog: () => !!dialogRequest,
    cancelDialog: () => { if(dialog.open) dialog.close('cancel'); }
  };
})();
