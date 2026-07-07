import React from 'react';
import { FormLabel, Button } from '../../components/style/export';
import PropertyStyle from './shared-property-style';

interface PropertyToggleProps {
  value: any;
  onUpdate: (val: any) => any;
  configs: {
    label?: string;
    actionName?: string;
    hook?: (val: any, sourceElement: any, internalState: any, state: any) => Promise<any>;
    [key: string]: any;
  };
  sourceElement?: any;
  internalState?: any;
  state: any;
}

export default function PropertyToggle({ value, onUpdate, configs, sourceElement, internalState, state }: PropertyToggleProps) {

  const update = (val: any): any => {
    if (configs.hook) {
      return configs.hook(val, sourceElement, internalState, state).then((_val: any) => {
        return onUpdate(_val);
      });
    }
    return onUpdate(val);
  };

  return (
    <table className="PropertyToggle" style={PropertyStyle.tableStyle}>
      <tbody>
        <tr>
          <td style={PropertyStyle.firstTdStyle}><FormLabel>{configs.label}</FormLabel></td>
          <td>
            <Button onClick={(e: React.MouseEvent) => update(!value)} size="small">{configs.actionName}</Button>
          </td>
        </tr>
      </tbody>
    </table>
  );
}