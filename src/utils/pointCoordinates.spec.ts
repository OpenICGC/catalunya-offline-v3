import {expect} from 'chai';
import {
  formatCoordinate,
  formatHeight,
  isValidHeight,
  isValidLatitude,
  isValidLongitude,
  isValidPointCoordinates,
  parseCoordinateInput
} from './pointCoordinates';

describe('pointCoordinates', () => {
  describe('parseCoordinateInput', () => {
    it('should parse valid integer, decimal, negative, and leading/trailing dot numbers', () => {
      expect(parseCoordinateInput('41.72345')).to.equal(41.72345);
      expect(parseCoordinateInput('-3.68123')).to.equal(-3.68123);
      expect(parseCoordinateInput('0')).to.equal(0);
      expect(Object.is(parseCoordinateInput('-0'), 0)).to.equal(true);
      expect(parseCoordinateInput('41.')).to.equal(41);
      expect(parseCoordinateInput('41.0')).to.equal(41);
      expect(parseCoordinateInput('.5')).to.equal(0.5);
      expect(parseCoordinateInput('-.5')).to.equal(-0.5);
      expect(parseCoordinateInput(' 41.5 ')).to.equal(41.5);
    });

    it('should return undefined for empty, incomplete, or non-numeric inputs', () => {
      expect(parseCoordinateInput('')).to.equal(undefined);
      expect(parseCoordinateInput('   ')).to.equal(undefined);
      expect(parseCoordinateInput('-')).to.equal(undefined);
      expect(parseCoordinateInput('.')).to.equal(undefined);
      expect(parseCoordinateInput('-.')).to.equal(undefined);
      expect(parseCoordinateInput('abc')).to.equal(undefined);
      expect(parseCoordinateInput('41.5abc')).to.equal(undefined);
      expect(parseCoordinateInput('41,5')).to.equal(undefined);
      expect(parseCoordinateInput('41.5.2')).to.equal(undefined);
      expect(parseCoordinateInput('1e500')).to.equal(undefined);
      expect(parseCoordinateInput('9'.repeat(400))).to.equal(undefined);
    });
  });

  describe('validators', () => {
    it('should validate longitude within [-180, 180]', () => {
      expect(isValidLongitude(-180)).to.equal(true);
      expect(isValidLongitude(0)).to.equal(true);
      expect(isValidLongitude(180)).to.equal(true);
      expect(isValidLongitude(-180.0001)).to.equal(false);
      expect(isValidLongitude(180.0001)).to.equal(false);
      expect(isValidLongitude(NaN)).to.equal(false);
      expect(isValidLongitude(Infinity)).to.equal(false);
      expect(isValidLongitude(undefined)).to.equal(false);
      expect(isValidLongitude(null)).to.equal(false);
    });

    it('should validate latitude within [-90, 90]', () => {
      expect(isValidLatitude(-90)).to.equal(true);
      expect(isValidLatitude(41.72345)).to.equal(true);
      expect(isValidLatitude(90)).to.equal(true);
      expect(isValidLatitude(-90.0001)).to.equal(false);
      expect(isValidLatitude(90.0001)).to.equal(false);
      expect(isValidLatitude(421.72345)).to.equal(false);
      expect(isValidLatitude(NaN)).to.equal(false);
      expect(isValidLatitude(undefined)).to.equal(false);
      expect(isValidLatitude(null)).to.equal(false);
    });

    it('should validate finite height values', () => {
      expect(isValidHeight(0)).to.equal(true);
      expect(isValidHeight(-50)).to.equal(true);
      expect(isValidHeight(3143.5)).to.equal(true);
      expect(isValidHeight(NaN)).to.equal(false);
      expect(isValidHeight(Infinity)).to.equal(false);
      expect(isValidHeight(undefined)).to.equal(false);
      expect(isValidHeight(null)).to.equal(false);
    });

    it('should validate GeoJSON point coordinate tuples', () => {
      expect(isValidPointCoordinates([1.82345, 41.72345])).to.equal(true);
      expect(isValidPointCoordinates([1.82345, 41.72345, 500])).to.equal(true);
      expect(isValidPointCoordinates([1.82345])).to.equal(false);
      expect(isValidPointCoordinates([1.82345, 91])).to.equal(false);
      expect(isValidPointCoordinates([181, 41.72345])).to.equal(false);
      expect(isValidPointCoordinates([1.82345, NaN])).to.equal(false);
      expect(isValidPointCoordinates(undefined)).to.equal(false);
    });
  });

  describe('formatters', () => {
    it('should format finite coordinates safely and return empty string for invalid values', () => {
      expect(formatCoordinate(41.723456)).to.equal('41.72346');
      expect(formatCoordinate(41.5)).to.equal('41.5');
      expect(formatCoordinate(0)).to.equal('0');
      expect(formatCoordinate(undefined)).to.equal('');
      expect(formatCoordinate(null)).to.equal('');
      expect(formatCoordinate(NaN)).to.equal('');
    });

    it('should format height including 0 and return empty string for missing/invalid values', () => {
      expect(formatHeight(1225)).to.equal('1225');
      expect(formatHeight(0)).to.equal('0');
      expect(formatHeight(-15)).to.equal('-15');
      expect(formatHeight(undefined)).to.equal('');
      expect(formatHeight(null)).to.equal('');
      expect(formatHeight(NaN)).to.equal('');
    });
  });
});
