/**
 * Build-time i18n transform.
 *
 * Wraps Chinese UI text in `globalThis.__t(...)` so one dictionary covers every
 * screen without importing a hook into 87 files. It touches exactly three
 * shapes:
 *
 *   JSX text      <Text>连接</Text>        -> <Text>{__t('连接')}</Text>
 *   JSX attribute label="配对码"          -> label={__t('配对码')}
 *   string literal setError('...')        -> setError(__t('...'))
 *
 * Skipped: object keys, import specifiers, and anything already inside a
 * `t(...)` call, so the hand-translated screens do not get double-wrapped.
 */

module.exports = function i18nPlugin({ types }) {
  const HAS_CJK = /[\u4e00-\u9fff]/;

  // True when this literal is already the argument of __t(...) or t(...), so a
  // replacement is never wrapped again.
  const alreadyWrapped = (node) =>
    node.type === 'CallExpression' &&
    ((node.callee.type === 'Identifier' && node.callee.name === 't') ||
      (node.callee.type === 'MemberExpression' &&
        node.callee.object.type === 'Identifier' &&
        node.callee.object.name === 'globalThis' &&
        node.callee.property.type === 'Identifier' &&
        node.callee.property.name === '__t'));

  const callT = (value) =>
    types.callExpression(
      types.memberExpression(types.identifier('globalThis'), types.identifier('__t')),
      [types.stringLiteral(value)],
    );

  return {
    name: 'dsh-i18n',
    visitor: {
      JSXText(path) {
        const raw = path.node.value;
        if (!HAS_CJK.test(raw)) return;
        const text = raw.trim();
        if (text.length === 0) return;
        path.replaceWith(types.jsxExpressionContainer(callT(text)));
      },

      JSXAttribute(path) {
        const value = path.node.value;
        if (value === null || value.type !== 'StringLiteral') return;
        if (!HAS_CJK.test(value.value)) return;
        path.node.value = types.jsxExpressionContainer(callT(value.value));
      },

      StringLiteral(path) {
        const value = path.node.value;
        if (!HAS_CJK.test(value)) return;

        const parent = path.parent;
        if (parent.type === 'ImportDeclaration') return;
        if (parent.type === 'ExportNamedDeclaration' || parent.type === 'ExportAllDeclaration') return;
        if (parent.type === 'ObjectProperty' && parent.key === path.node) return;
        if (parent.type === 'ObjectMethod' && parent.key === path.node) return;
        if (parent.type === 'JSXAttribute') return; // handled above
        // Already translated, by hand or by this visitor.
        if (alreadyWrapped(parent)) return;
        if (
          parent.type === 'MemberExpression' &&
          parent.property === path.node &&
          !parent.computed
        ) {
          return;
        }

        path.replaceWith(callT(value));
      },
    },
  };
};
