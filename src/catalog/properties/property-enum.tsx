import React, { ChangeEvent } from 'react';
import { Seq } from 'immutable';
import { FormLabel, FormSelect } from '../../components/style/export';
import PropertyStyle from './shared-property-style';

interface PropertyEnumProps {
  value: any;
  onUpdate: (val: any) => any;
  configs: {
    label?: string;
    values?: { [key: string]: string };
    hook?: (val: any, sourceElement: any, internalState: any, state: any) => Promise<any>;
    [key: string]: any;
  };
  sourceElement?: any;
  internalState?: any;
  state: any;
}

export default function PropertyEnum({ value, onUpdate, configs, sourceElement, internalState, state }: PropertyEnumProps) {

  const update = (val: any): any => {
    if (configs.hook) {
      return configs.hook(val, sourceElement, internalState, state).then((_val: any) => {
        return onUpdate(_val);
      });
    }
    return onUpdate(val);
  };

  return (
    <table className="PropertyEnum" style={PropertyStyle.tableStyle}>
      <tbody>
        <tr>
          <td style={PropertyStyle.firstTdStyle}><FormLabel>{configs.label}</FormLabel></td>
          <td>
            <FormSelect value={value} onChange={(event: ChangeEvent<HTMLSelectElement>) => update(event.target.value)}>
              {Seq(configs.values)
                .entrySeq()
                .map(([key, val]: [string, string]) => <option key={key} value={key}>{val}</option>)}
            </FormSelect>
          </td>
        </tr>
      </tbody>
    </table>
  );
}