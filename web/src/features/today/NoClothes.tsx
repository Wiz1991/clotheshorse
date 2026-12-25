import { Drawing } from '../../components/Drawing.tsx';
import { Page } from '../../components/Page.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { WeatherNow } from '../weather/WeatherNow.tsx';

export function NoClothes() {
  const { s: state, act } = useApp();
  const isWide = useWide();
  const addSample = () => act('POST', '/api/sample', undefined, 'Sample added');
  return (
    <Page>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid justify-items-center gap-4 pt-[6vh]">
          <Drawing name="empty" className="w-64" />
          <h1 className="text-base font-medium">No clothes yet</h1>
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild>
              <a href="#add">
                <Icon name="plus" />
                Add clothes
              </a>
            </Button>
            <Button variant="outline" onClick={addSample}>
              <Icon name="wardrobe" size={18} />
              Sample wardrobe
            </Button>
          </div>
        </div>
        {isWide && state.forecast && (
          <div>
            <WeatherNow forecast={state.forecast} now={state.now} />
          </div>
        )}
      </div>
    </Page>
  );
}
