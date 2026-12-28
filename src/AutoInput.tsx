import React, { useLayoutEffect, useRef } from 'react';
import { TextInput, TextInputProps } from 'react-native';

// Case de texte qui grandit pour montrer tout ce qui est écrit.
export default function AutoInput(props: TextInputProps) {
  const ref = useRef<any>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element?.style) return;
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight + 2}px`;
  }, [props.value]);

  return <TextInput {...props} multiline ref={ref} />;
}
