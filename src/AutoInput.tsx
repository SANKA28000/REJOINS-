import React, { useLayoutEffect, useRef } from 'react';
import { TextInput, TextInputProps } from 'react-native';
import { KEYBOARD } from './keyboard';

// Case de texte qui grandit pour montrer tout ce qui est écrit.
export default function AutoInput(props: TextInputProps) {
  const ref = useRef<any>(null);
  const length = useRef(0);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element?.style) return;
    // On ne remet à zéro que si le texte raccourcit : sinon le clavier perd ses propositions.
    const size = (props.value || '').length;
    if (size < length.current || !length.current) element.style.height = 'auto';
    length.current = size;
    element.style.height = `${element.scrollHeight + 2}px`;
  }, [props.value]);

  return <TextInput {...KEYBOARD} autoCapitalize="sentences" {...props} multiline ref={ref} />;
}
