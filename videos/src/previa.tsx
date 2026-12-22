import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { VistaCaballos } from './VistaCaballos';
registerRoot(() => <Composition id="Caballos" component={VistaCaballos} width={1080} height={1080} fps={30} durationInFrames={120} />);
