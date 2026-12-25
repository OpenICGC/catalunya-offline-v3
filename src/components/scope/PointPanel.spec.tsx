import React, {useState} from 'react';
import ReactDOM from 'react-dom';
import {act, Simulate} from 'react-dom/test-utils';
import {expect} from 'chai';
import maplibregl from 'maplibre-gl';
import ThemeProvider from '@mui/material/styles/ThemeProvider';

import PointPanel from './PointPanel';
import theme from '../../theme';
import {Scope, ScopePoint} from '../../types/commonTypes';
import useEditingPosition from '../../hooks/singleton/useEditingPosition';
import useViewport from '../../hooks/singleton/useViewport';

const sampleScope: Scope = {
  id: 'scope-1',
  name: 'Montseny',
  color: '#095c7a'
};

const createPoint = (coordinates: Array<number>): ScopePoint => ({
  type: 'Feature',
  id: 'point-1',
  geometry: {
    type: 'Point',
    coordinates
  },
  properties: {
    name: 'Punt 1',
    timestamp: 1700000000000,
    description: '',
    images: [],
    isVisible: true
  }
});

describe('PointPanel coordinate editing', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    ReactDOM.unmountComponentAtNode(container);
    container.remove();
  });

  const renderPointPanel = (initialPoint: ScopePoint, initialIsEditing = true) => {
    let latestPoint = initialPoint;
    let latestIsEditing = initialIsEditing;
    let editingPositionApi: ReturnType<typeof useEditingPosition> | undefined;
    let viewportApi: ReturnType<typeof useViewport> | undefined;

    const Harness = () => {
      const [point, setPoint] = useState<ScopePoint>(initialPoint);
      const [isEditing, setIsEditing] = useState<boolean>(initialIsEditing);
      editingPositionApi = useEditingPosition();
      viewportApi = useViewport();
      return (
        <ThemeProvider theme={theme}>
          <PointPanel
            scope={sampleScope}
            point={point}
            numPoints={1}
            numTracks={0}
            isEditing={isEditing}
            onEditing={(nextEditing) => {
              latestIsEditing = nextEditing;
              setIsEditing(nextEditing);
            }}
            onBackButtonClick={() => undefined}
            onPointChange={(updated) => {
              latestPoint = updated;
              setPoint(updated);
            }}
            onGoTo={() => undefined}
          />
        </ThemeProvider>
      );
    };

    act(() => {
      ReactDOM.render(<Harness />, container);
    });

    const getLocationSection = () => {
      const locationSection = container.querySelector('#location');
      expect(locationSection !== null).to.equal(true);
      return locationSection as HTMLElement;
    };

    const getLocationInputs = () => {
      const inputs = Array.from(getLocationSection().querySelectorAll('input'));
      expect(inputs).to.have.lengthOf(3);
      return {
        latInput: inputs[0],
        lonInput: inputs[1],
        heightInput: inputs[2]
      };
    };

    const getEditPositionButton = () => {
      const button = getLocationSection().querySelector('button');
      expect(button !== null).to.equal(true);
      return button as HTMLButtonElement;
    };

    const getActionButtons = () => {
      const buttons = Array.from(container.querySelectorAll('button'));
      return {
        cancelButton: buttons[buttons.length - 2],
        acceptButton: buttons[buttons.length - 1]
      };
    };

    return {
      getLatestPoint: () => latestPoint,
      getLatestIsEditing: () => latestIsEditing,
      getEditingPosition: () => editingPositionApi!,
      getViewport: () => viewportApi!,
      getLocationInputs,
      getEditPositionButton,
      getActionButtons
    };
  };

  it('should not crash or corrupt latitude when typing "-" in height on a 2D captured point', () => {
    const {getLatestPoint, getLocationInputs, getActionButtons} = renderPointPanel(
      createPoint([1.82345, 41.72345])
    );

    const {heightInput} = getLocationInputs();

    act(() => {
      heightInput.value = '-';
      Simulate.change(heightInput);
    });

    const coords = getLatestPoint().geometry.coordinates;
    expect(coords).to.deep.equal([1.82345, 41.72345]);
    expect(() => new maplibregl.LngLat(coords[0], coords[1])).to.not.throw();
    expect(getActionButtons().acceptButton.disabled).to.equal(true);
  });

  it('should not emit out-of-range latitude that crashes MapLibre LngLat while typing', () => {
    const {getLatestPoint, getLocationInputs, getActionButtons} = renderPointPanel(
      createPoint([1.82345, 41.72345])
    );

    const {latInput} = getLocationInputs();

    act(() => {
      latInput.value = '421.72345';
      Simulate.change(latInput);
    });

    const coords = getLatestPoint().geometry.coordinates;
    expect(() => new maplibregl.LngLat(coords[0], coords[1])).to.not.throw();
    expect(getLocationInputs().latInput.value).to.equal('421.72345');
    expect(getActionButtons().acceptButton.disabled).to.equal(true);

    act(() => {
      const input = getLocationInputs().latInput;
      input.value = '42.72345';
      Simulate.change(input);
    });

    expect(getLatestPoint().geometry.coordinates).to.deep.equal([1.82345, 42.72345]);
    expect(getActionButtons().acceptButton.disabled).to.equal(false);
  });

  it('should not emit NaN coordinates when entering non-numeric or intermediate input', () => {
    const {getLatestPoint, getLocationInputs, getActionButtons} = renderPointPanel(
      createPoint([1.82345, 41.72345])
    );

    const {latInput, lonInput} = getLocationInputs();

    act(() => {
      latInput.value = '.';
      Simulate.change(latInput);
    });
    expect(() => new maplibregl.LngLat(
      getLatestPoint().geometry.coordinates[0],
      getLatestPoint().geometry.coordinates[1]
    )).to.not.throw();
    expect(getActionButtons().acceptButton.disabled).to.equal(true);

    act(() => {
      latInput.value = '41.5';
      Simulate.change(latInput);
    });
    expect(getLatestPoint().geometry.coordinates).to.deep.equal([1.82345, 41.5]);

    act(() => {
      lonInput.value = '-';
      Simulate.change(lonInput);
    });
    expect(getLocationInputs().lonInput.value).to.equal('-');
    expect(getActionButtons().acceptButton.disabled).to.equal(true);

    act(() => {
      lonInput.value = '-0.5';
      Simulate.change(lonInput);
    });
    expect(getLatestPoint().geometry.coordinates).to.deep.equal([-0.5, 41.5]);
    expect(getActionButtons().acceptButton.disabled).to.equal(false);
  });

  it('should preserve decimal typing like "41." and "41.0" without snapping back', () => {
    const {getLatestPoint, getLocationInputs} = renderPointPanel(
      createPoint([1.82345, 41.72345])
    );

    const {latInput} = getLocationInputs();

    act(() => {
      latInput.value = '41.';
      Simulate.change(latInput);
    });
    expect(getLocationInputs().latInput.value).to.equal('41.');

    act(() => {
      latInput.value = '41.0';
      Simulate.change(latInput);
    });
    expect(getLocationInputs().latInput.value).to.equal('41.0');

    act(() => {
      latInput.value = '41.05';
      Simulate.change(latInput);
    });
    expect(getLocationInputs().latInput.value).to.equal('41.05');
    expect(getLatestPoint().geometry.coordinates).to.deep.equal([1.82345, 41.05]);
  });

  it('should allow adding, editing, zeroing, and clearing height while preserving lon/lat precision', () => {
    const {getLatestPoint, getLocationInputs} = renderPointPanel(
      createPoint([1.82345678, 41.72345678])
    );

    const {heightInput} = getLocationInputs();

    act(() => {
      heightInput.value = '250';
      Simulate.change(heightInput);
    });
    expect(getLatestPoint().geometry.coordinates).to.deep.equal([1.82345678, 41.72345678, 250]);

    act(() => {
      heightInput.value = '0';
      Simulate.change(heightInput);
    });
    expect(getLatestPoint().geometry.coordinates).to.deep.equal([1.82345678, 41.72345678, 0]);

    act(() => {
      heightInput.value = '';
      Simulate.change(heightInput);
    });
    expect(getLatestPoint().geometry.coordinates).to.deep.equal([1.82345678, 41.72345678]);
    expect(getLocationInputs().heightInput.value).to.equal('');
  });

  it('should display 0 height in read-only mode and disable position editor button when not editing', () => {
    const {getLocationInputs, getEditPositionButton} = renderPointPanel(
      createPoint([1.82345, 41.72345, 0]),
      false
    );

    const {latInput, lonInput, heightInput} = getLocationInputs();
    expect(latInput.value).to.equal('41.72345');
    expect(lonInput.value).to.equal('1.82345');
    expect(heightInput.value).to.equal('0');
    expect(getEditPositionButton().disabled).to.equal(true);
  });

  it('should render and allow repairing a point with previously corrupted coordinates', () => {
    const {getLatestPoint, getLocationInputs, getActionButtons} = renderPointPanel(
      createPoint([1.82345, null as unknown as number])
    );

    const {latInput} = getLocationInputs();
    expect(latInput.value).to.equal('');
    expect(getActionButtons().acceptButton.disabled).to.equal(true);

    act(() => {
      latInput.value = '41.72345';
      Simulate.change(latInput);
    });

    expect(getLatestPoint().geometry.coordinates).to.deep.equal([1.82345, 41.72345]);
    expect(getActionButtons().acceptButton.disabled).to.equal(false);
  });

  it('should restore original coordinates when canceling edit mode', () => {
    const {getLatestPoint, getLatestIsEditing, getLocationInputs, getActionButtons} = renderPointPanel(
      createPoint([1.82345, 41.72345, 500])
    );

    const {latInput} = getLocationInputs();

    act(() => {
      latInput.value = '42.1';
      Simulate.change(latInput);
    });
    expect(getLatestPoint().geometry.coordinates).to.deep.equal([1.82345, 42.1, 500]);

    act(() => {
      Simulate.click(getActionButtons().cancelButton);
    });

    expect(getLatestIsEditing()).to.equal(false);
    expect(getLatestPoint().geometry.coordinates).to.deep.equal([1.82345, 41.72345, 500]);
    expect(getLocationInputs().latInput.value).to.equal('41.72345');
  });

  it('should not duplicate elevation when canceling PositionEditor and should sync inputs on accept', () => {
    const {
      getLatestPoint,
      getEditingPosition,
      getViewport,
      getLocationInputs,
      getEditPositionButton
    } = renderPointPanel(createPoint([1.82345, 41.72345, 500]));

    act(() => {
      Simulate.click(getEditPositionButton());
    });
    expect(getEditingPosition().isEditing).to.equal(true);

    act(() => {
      getEditingPosition().cancel();
    });
    expect(getLatestPoint().geometry.coordinates).to.deep.equal([1.82345, 41.72345, 500]);

    act(() => {
      Simulate.click(getEditPositionButton());
    });
    act(() => {
      getViewport().setViewport({longitude: 2.154, latitude: 41.39});
    });
    act(() => {
      getEditingPosition().accept();
    });

    expect(getLatestPoint().geometry.coordinates).to.deep.equal([2.154, 41.39, 500]);
    expect(getLocationInputs().latInput.value).to.equal('41.39');
    expect(getLocationInputs().lonInput.value).to.equal('2.154');
    expect(getLocationInputs().heightInput.value).to.equal('500');
  });
});
