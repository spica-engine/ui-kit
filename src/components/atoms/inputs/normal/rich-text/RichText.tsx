import { FC, JSX, memo, MutableRefObject, useCallback, useEffect, useId, useRef } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { cx } from "@utils/cx";
import styles from "./RichText.module.scss";
import { ExtendedTextNode } from "./plugins/ExtendedTextNode";
import { $createParagraphNode, $getRoot, EditorState, LexicalEditor, TextNode } from "lexical";
import { CodeHighlightNode, CodeNode } from "@lexical/code";
import { ListNode, ListItemNode } from "@lexical/list";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { $generateHtmlFromNodes, $generateNodesFromDOM } from "@lexical/html";
import LexicalContent from "./LexicalContent";
import FlexElement, { TypeFlexElement } from "@atoms/flex-element/FlexElement";
import Text from "@atoms/text/Text";
import Icon from "@atoms/icon/Icon";
import { IconName } from "@utils/iconList";

export type TypeRichTextInput = {
  headerProps?: {
    icon?: IconName;
    label?: string;
  };
  value?: string;
  className?: string;
  onChange?: (value: string) => void;
  description?: string;
  contentProps?: TypeFlexElement;
  placeHolder?: string | JSX.Element;
  /** Show the small type badge next to the label (hidden by default). */
  showTypeBadge?: boolean;
};

/**
 * Applies a new `value` prop to the editor after mount, unless it is the HTML the editor
 * itself just emitted (so typing is never interrupted).
 */
const ValueSyncPlugin: FC<{
  value: string;
  lastEmittedRef: MutableRefObject<string | undefined>;
  apply: (editor: LexicalEditor, html: string) => void;
}> = ({ value, lastEmittedRef, apply }) => {
  const [editor] = useLexicalComposerContext();
  const prevValueRef = useRef(value);
  const applyRef = useRef(apply);
  applyRef.current = apply;
  useEffect(() => {
    // Only react to an actual change of the prop (the initial value is applied by initialConfig).
    if (value === prevValueRef.current) return;
    prevValueRef.current = value;
    if (value === lastEmittedRef.current) return;
    editor.update(() => applyRef.current(editor, value));
  }, [value, editor, lastEmittedRef]);
  return null;
};

const RichTextInput: FC<TypeRichTextInput> = ({
  className = "",
  value = "<p></p>",
  headerProps,
  description,
  onChange,
  contentProps,
  placeHolder,
  showTypeBadge = false,
}) => {
  const uid = useId();
  const labelId = `${uid}-label`;
  const descriptionId = `${uid}-description`;
  const lastEmittedRef = useRef<string | undefined>(undefined);
  const updateHTML = (editor: LexicalEditor, value: string) => {
    const root = $getRoot();
    const parser = new DOMParser();
    const dom = parser.parseFromString(value, "text/html");
    const nodes = $generateNodesFromDOM(editor, dom);
    root.clear();

    try {
      root.append(...nodes);
    } catch {
      const p = $createParagraphNode();
      p.append(...nodes);
      root.append(p);
    }
  };

  const prepopulatedRichText = (editor: LexicalEditor, html: string) => {
    updateHTML(editor, html);
    return editor;
  };

  const initialConfig = {
    namespace: "RichTextInput",
    onError: (error: Error) => {
      console.error("Lexical Error:", error);
    },
    editorState: (editor: any) => prepopulatedRichText(editor, value as string),
    nodes: [
      ExtendedTextNode,
      {
        replace: TextNode,
        with: (node: TextNode) => new ExtendedTextNode(node.__text),
      },
      ListNode,
      ListItemNode,
      HeadingNode,
      QuoteNode,
      CodeNode,
      CodeHighlightNode,
    ],
  };

  const handleChange = useCallback(
    (state: EditorState, editor: LexicalEditor) => {
      state.read(() => {
        const htmlString = $generateHtmlFromNodes(editor, null);
        lastEmittedRef.current = htmlString;
        onChange?.(htmlString);
      });
    },
    [onChange]
  );

  return (
    <FlexElement
      direction="vertical"
      alignment="leftTop"
      dimensionX="fill"
      className={cx(styles.field, className)}
    >
      {headerProps?.label && (
        <div className={styles.fieldHead}>
          <div className={styles.fieldName}>
            {headerProps.icon && <Icon className={styles.icon} name={headerProps.icon} />}
            <span id={labelId}>{headerProps.label}</span>
          </div>
          {showTypeBadge && <span className={styles.fieldType}>richtext</span>}
        </div>
      )}

      <LexicalComposer initialConfig={initialConfig}>
        <LexicalContent
          editorAriaLabelledBy={headerProps?.label ? labelId : undefined}
          editorAriaDescribedBy={description ? descriptionId : undefined}
          {...contentProps}
          onChange={handleChange}
          placeHolder={placeHolder}
        />
        <ValueSyncPlugin value={value} lastEmittedRef={lastEmittedRef} apply={updateHTML} />
      </LexicalComposer>
      {description && (
        <Text size="xsmall" className={styles.description} id={descriptionId}>
          {description}
        </Text>
      )}
    </FlexElement>
  );
};

export default memo(RichTextInput);
