/**
 * 补齐 Naive UI 缺失的无障碍属性（这些问题无法通过组件 props 设置）：
 * 1. NCard 的 header 渲染了 role="heading" 却没有 aria-level，Lighthouse 会报 aria-required-attr；
 * 2. NInputNumber 自带的加减按钮只有图标，没有可访问名称，Lighthouse 会报 button-name。
 * 使用 MutationObserver 覆盖 hydration 之后以及弹窗等异步渲染的节点。
 */
const CARD_HEADING_SELECTOR =
    '.n-card-header[role="heading"], .n-card-header__main[role="heading"]';

const INPUT_NUMBER_SELECTOR = '.n-input-number';

const STEPPER_LABELS = {
  minus: '减少数量',
  add: '增加数量'
};

function enhance(root: ParentNode) {
  root.querySelectorAll<HTMLElement>(CARD_HEADING_SELECTOR).forEach((heading) => {
    if (!heading.hasAttribute('aria-level')) {
      heading.setAttribute('aria-level', '2');
    }
  });

  root.querySelectorAll<HTMLElement>(INPUT_NUMBER_SELECTOR).forEach((inputNumber) => {
    // 自定义 suffix 会被包在 .n-input-number-suffix 中，这里只取直属于容器槽位的加减按钮
    const prefixButtons = Array.from(
        inputNumber.querySelectorAll<HTMLButtonElement>('.n-input__prefix > button.n-button')
    );
    const suffixButtons = Array.from(
        inputNumber.querySelectorAll<HTMLButtonElement>('.n-input__suffix > button.n-button')
    );

    prefixButtons.forEach((button) => {
      if (!button.hasAttribute('aria-label')) {
        button.setAttribute('aria-label', STEPPER_LABELS.minus);
      }
    });

    const labels = suffixButtons.length >= 2
        ? [STEPPER_LABELS.minus, STEPPER_LABELS.add]
        : [STEPPER_LABELS.add];
    suffixButtons.forEach((button, index) => {
      if (!button.hasAttribute('aria-label')) {
        button.setAttribute('aria-label', labels[index] ?? STEPPER_LABELS.add);
      }
    });
  });
}

function containsRelevantNode(element: Element) {
  return element.matches(CARD_HEADING_SELECTOR)
      || element.matches(INPUT_NUMBER_SELECTOR)
      || !!element.querySelector(CARD_HEADING_SELECTOR)
      || !!element.querySelector(INPUT_NUMBER_SELECTOR);
}

export default defineNuxtPlugin(() => {
  enhance(document.body ?? document.documentElement);

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType !== Node.ELEMENT_NODE) {
          return;
        }
        const element = node as Element;
        if (containsRelevantNode(element)) {
          enhance(element);
        }
      });
    }
  });

  observer.observe(document.body ?? document.documentElement, {
    childList: true,
    subtree: true
  });
});
