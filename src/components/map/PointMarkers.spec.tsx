import React from 'react';
import ReactDOM from 'react-dom';
import {act} from 'react-dom/test-utils';
import {expect} from 'chai';

import PointMarkers from './PointMarkers';
import {ScopePoint} from '../../types/commonTypes';

const createPoint = (id: string, coordinates: Array<number>): ScopePoint => ({
  type: 'Feature',
  id,
  geometry: {
    type: 'Point',
    coordinates
  },
  properties: {
    name: `Point ${id}`,
    timestamp: 1700000000000,
    description: '',
    images: [],
    isVisible: true
  }
});

describe('PointMarkers', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    ReactDOM.unmountComponentAtNode(container);
    container.remove();
  });

  it('should skip points with invalid or corrupted coordinates without crashing', () => {
    const invalidPoints: ScopePoint[] = [
      createPoint('truncated', [1.82345]),
      createPoint('nan-lat', [1.82345, NaN]),
      createPoint('null-lat', [1.82345, null as unknown as number]),
      createPoint('out-of-range-lat', [1.82345, 421.72345]),
      createPoint('out-of-range-lon', [181, 41.72345])
    ];

    expect(() => {
      act(() => {
        ReactDOM.render(<PointMarkers points={invalidPoints} defaultColor="#095c7a" />, container);
      });
    }).to.not.throw();

    expect(container.childElementCount).to.equal(0);
  });
});
