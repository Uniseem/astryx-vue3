// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, defineComponent, h, watch, type PropType} from 'vue';
import type {ResolvedPoint, SeriesContext, SeriesDef} from '../types';
import {resolveGLDots} from './dotGL';
import {bindAttribute, useGLCanvas} from './glCanvas';
import {registerDotGeometry} from '../pointPick';
import {createProgram, glStaticColor, hexToGL} from './glWebgl';

const VERT_VIS = `
  attribute vec2 a_position;
  uniform vec2 u_resolution;
  uniform float u_size;
  void main() {
    vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    gl_PointSize = u_size;
  }
`;

const FRAG_VIS = `
  precision mediump float;
  uniform vec3 u_color;
  uniform float u_opacity;
  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    if (dot(coord, coord) > 0.25) discard;
    gl_FragColor = vec4(u_color, u_opacity);
  }
`;

export interface DotGLInteractiveOptions {
  color: string;
  size?: number;
  opacity?: number;
}

function locations(gl: WebGLRenderingContext, program: WebGLProgram) {
  return {
    position: gl.getAttribLocation(program, 'a_position'),
    resolution: gl.getUniformLocation(program, 'u_resolution'),
    size: gl.getUniformLocation(program, 'u_size'),
  };
}

function makeVisibleScene(
  gl: WebGLRenderingContext,
  positions: () => Float32Array,
  options: () => DotGLInteractiveOptions,
) {
  const program = createProgram(gl, VERT_VIS, FRAG_VIS);
  const buffer = gl.createBuffer();
  function dispose() {
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
  }
  if (!program || !buffer) {
    dispose();
    return;
  }
  const {position, resolution, size} = locations(gl, program);
  const uniformColor = gl.getUniformLocation(program, 'u_color');
  const uniformOpacity = gl.getUniformLocation(program, 'u_opacity');
  let uploaded: Float32Array | undefined;

  return {
    draw(width: number, height: number, dpr: number) {
      const data = positions();
      const {color, size: diameter = 6, opacity = 0.8} = options();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      if (data !== uploaded) {
        bindAttribute(gl, buffer, position, 2, data);
        uploaded = data;
      }
      gl.uniform2f(resolution, width, height);
      gl.uniform1f(size, diameter * dpr);
      gl.uniform3f(uniformColor, ...hexToGL(color));
      gl.uniform1f(uniformOpacity, opacity);
      gl.drawArrays(gl.POINTS, 0, data.length / 2);
    },
    dispose,
  };
}

const DotGLInteractiveCanvas = defineComponent({
  props: {
    points: {type: Array as PropType<ResolvedPoint[]>, required: true},
    ctx: {type: Object as PropType<SeriesContext>, required: true},
    options: {type: Object as PropType<DotGLInteractiveOptions>, required: true},
  },
  setup(props) {
    const positions = computed(() => {
      const data = new Float32Array(props.points.length * 2);
      let length = 0;
      for (const {px, py} of props.points) {
        if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
        data[length++] = px;
        data[length++] = py;
      }
      return data.subarray(0, length);
    });
    const visible = useGLCanvas(
      () => props.ctx,
      gl => makeVisibleScene(gl, () => positions.value, () => props.options),
      {
        embedded: true,
        supersample: false,
        contextAttributes: {alpha: true, premultipliedAlpha: false, antialias: true},
      },
    );
    watch(() => [props.points, props.options], visible.schedule, {flush: 'post'});
    return () => {
      const {width, height} = props.ctx;
      return h('foreignObject', {x: 0, y: 0, width, height, style: {overflow: 'hidden'}}, [
        h('div', {ref: visible.host, style: {width: width + 'px', height: height + 'px'}}),
      ]);
    };
  },
});

export function dotGLInteractive(dataKey: string, options: DotGLInteractiveOptions): SeriesDef {
  const series: SeriesDef = {
    type: 'dotGLInteractive',
    color: glStaticColor(options.color),
    key: dataKey,
    dataKeys: [dataKey],
    layout: {},
    resolve: (ctx) => resolveGLDots(ctx, dataKey),
    render: (points, ctx) => h(DotGLInteractiveCanvas, {points, ctx, options}),
  };
  registerDotGeometry(series, {radius: (options.size ?? 6) / 2, surface: 'svg'});
  return series;
}
